/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

#ifndef SennitAlerts_h
#define SennitAlerts_h

#include "nsISennitAlerts.h"

class SennitAlerts final : public nsISennitAlerts {
 public:
  NS_DECL_ISUPPORTS
  NS_DECL_NSISENNITALERTS

 private:
  ~SennitAlerts() = default;
};

#endif
