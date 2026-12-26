/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

#include "SennitAlerts.h"

#include <windows.h>
#include <windows.data.xml.dom.h>
#include <windows.foundation.h>
#include <windows.ui.notifications.h>
#include <wrl/client.h>
#include <wrl/wrappers/corewrappers.h>

#include "mozilla/ToastNotificationHeaderOnlyUtils.h"
#include "nsAppDirectoryServiceDefs.h"
#include "nsAppRunner.h"
#include "nsDirectoryServiceUtils.h"
#include "nsIFile.h"
#include "nsString.h"
#include "nsTArray.h"
#include "nsXREDirProvider.h"
#include "prtime.h"

using namespace ABI::Windows::Data::Xml::Dom;
using namespace ABI::Windows::Foundation;
using namespace ABI::Windows::UI::Notifications;
using namespace Microsoft::WRL;
using namespace Microsoft::WRL::Wrappers;
using namespace mozilla::widget::toastnotification;

#define ENSURE(hr) NS_ENSURE_TRUE(SUCCEEDED(hr), NS_ERROR_FAILURE)

NS_IMPL_ISUPPORTS(SennitAlerts, nsISennitAlerts)

static nsresult GetNotifier(ComPtr<IToastNotificationManagerStatics>& aManager,
                            ComPtr<IToastNotifier>& aNotifier) {
  // The installer registers this name with Windows. Firefox's own alerts use the same one.
  nsAutoString hash;
  nsresult rv = gDirServiceProvider->GetInstallHash(hash);
  NS_ENSURE_SUCCESS(rv, rv);
  nsAutoString app = u"SennitToast-"_ns + hash;
  ENSURE(GetActivationFactory(
      HStringReference(
          RuntimeClass_Windows_UI_Notifications_ToastNotificationManager)
          .Get(),
      &aManager));
  ENSURE(aManager->CreateToastNotifierWithId(HStringReference(app.get()).Get(),
                                             &aNotifier));
  return NS_OK;
}

// Calls aEach with every waiting alert and its tag.
template <typename F>
static nsresult ForEachWaiting(IToastNotifier* aNotifier, F&& aEach) {
  ComPtr<Collections::IVectorView<ScheduledToastNotification*>> list;
  ENSURE(aNotifier->GetScheduledToastNotifications(&list));
  unsigned int size = 0;
  ENSURE(list->get_Size(&size));
  for (unsigned int i = 0; i < size; i++) {
    ComPtr<IScheduledToastNotification> toast;
    ComPtr<IScheduledToastNotification2> tagged;
    HString tag;
    ENSURE(list->GetAt(i, &toast));
    ENSURE(toast.As(&tagged));
    ENSURE(tagged->get_Tag(tag.GetAddressOf()));
    unsigned int length = 0;
    const wchar_t* text = tag.GetRawBuffer(&length);
    nsresult rv = aEach(toast.Get(), nsDependentSubstring(text, length));
    NS_ENSURE_SUCCESS(rv, rv);
  }
  return NS_OK;
}

NS_IMETHODIMP
SennitAlerts::GetAllowed(bool* aAllowed) {
  ComPtr<IToastNotificationManagerStatics> manager;
  ComPtr<IToastNotifier> notifier;
  nsresult rv = GetNotifier(manager, notifier);
  NS_ENSURE_SUCCESS(rv, rv);
  NotificationSetting setting;
  HRESULT hr = notifier->get_Setting(&setting);
  // Before the first alert Windows has no setting for the app, unless alerts are off for all of them.
  *aAllowed = hr == HRESULT_FROM_WIN32(ERROR_NOT_FOUND);
  if (!*aAllowed) {
    ENSURE(hr);
    *aAllowed = setting == NotificationSetting_Enabled;
  }
  return NS_OK;
}

NS_IMETHODIMP
SennitAlerts::Schedule(const nsAString& aTag, const nsAString& aText,
                       int64_t aTime) {
  NS_ENSURE_TRUE(!aTag.IsEmpty() && aTag.Length() <= 64, NS_ERROR_INVALID_ARG);
  NS_ENSURE_TRUE(aTime > PR_Now() / PR_USEC_PER_MSEC, NS_ERROR_INVALID_ARG);
  ComPtr<IToastNotificationManagerStatics> manager;
  ComPtr<IToastNotifier> notifier;
  nsresult rv = GetNotifier(manager, notifier);
  NS_ENSURE_SUCCESS(rv, rv);

  ComPtr<IXmlDocument> xml;
  ENSURE(manager->GetTemplateContent(ToastTemplateType_ToastText01, &xml));
  ComPtr<IXmlNodeList> places;
  ComPtr<IXmlNode> place, text, added;
  ComPtr<IXmlText> words;
  ENSURE(xml->GetElementsByTagName(HStringReference(L"text").Get(), &places));
  ENSURE(places->Item(0, &place));
  ENSURE(xml->CreateTextNode(
      HStringReference(PromiseFlatString(aText).get()).Get(), &words));
  ENSURE(words.As(&text));
  ENSURE(place->AppendChild(text.Get(), &added));

  // A click starts Sennit with these lines. Without the profile Windows would open the one that is used normally.
  nsCOMPtr<nsIFile> folder;
  rv = NS_GetSpecialDirectory(NS_APP_USER_PROFILE_50_DIR,
                              getter_AddRefs(folder));
  NS_ENSURE_SUCCESS(rv, rv);
  nsAutoString path;
  rv = folder->GetPath(path);
  NS_ENSURE_SUCCESS(rv, rv);
  nsAutoString launch = nsDependentString(kLaunchArgProgram) +
                        u"\n" MOZ_APP_NAME "\n"_ns +
                        nsDependentString(kLaunchArgProfile) + u"\n"_ns + path +
                        u"\n"_ns + nsDependentString(kLaunchArgTag) +
                        u"\nsennit-"_ns + aTag;
  ComPtr<IXmlElement> root;
  ENSURE(xml->get_DocumentElement(&root));
  ENSURE(root->SetAttribute(HStringReference(L"launch").Get(),
                            HStringReference(launch.get()).Get()));

  ComPtr<IScheduledToastNotificationFactory> factory;
  ENSURE(GetActivationFactory(
      HStringReference(
          RuntimeClass_Windows_UI_Notifications_ScheduledToastNotification)
          .Get(),
      &factory));
  // Windows counts in units of 100 nanoseconds since 1601.
  DateTime when{(aTime + 11644473600000LL) * 10000};
  ComPtr<IScheduledToastNotification> toast;
  ComPtr<IScheduledToastNotification2> tagged;
  ENSURE(factory->CreateScheduledToastNotification(xml.Get(), when, &toast));
  ENSURE(toast.As(&tagged));
  ENSURE(tagged->put_Tag(
      HStringReference(PromiseFlatString(aTag).get()).Get()));

  bool replaced;
  rv = Cancel(aTag, &replaced);
  NS_ENSURE_SUCCESS(rv, rv);
  ENSURE(notifier->AddToSchedule(toast.Get()));
  return NS_OK;
}

NS_IMETHODIMP
SennitAlerts::Cancel(const nsAString& aTag, bool* aFound) {
  *aFound = false;
  ComPtr<IToastNotificationManagerStatics> manager;
  ComPtr<IToastNotifier> notifier;
  nsresult rv = GetNotifier(manager, notifier);
  NS_ENSURE_SUCCESS(rv, rv);
  return ForEachWaiting(
      notifier.Get(),
      [&](IScheduledToastNotification* aToast, const nsAString& aFoundTag) {
        if (aFoundTag == aTag) {
          ENSURE(notifier->RemoveFromSchedule(aToast));
          *aFound = true;
        }
        return NS_OK;
      });
}

NS_IMETHODIMP
SennitAlerts::Waiting(nsTArray<nsString>& aTags) {
  ComPtr<IToastNotificationManagerStatics> manager;
  ComPtr<IToastNotifier> notifier;
  nsresult rv = GetNotifier(manager, notifier);
  NS_ENSURE_SUCCESS(rv, rv);
  return ForEachWaiting(
      notifier.Get(),
      [&](IScheduledToastNotification*, const nsAString& aFoundTag) {
        aTags.AppendElement(aFoundTag);
        return NS_OK;
      });
}
