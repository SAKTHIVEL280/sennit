// Opens the clickable designs in an installed browser with a throwaway profile.
// CHROMIUM and GECKO name the programs. Gecko can be Firefox or a browser built on it.
const puppeteer = require('puppeteer-core'), path = require('path'), { pathToFileURL } = require('url');
const paths = { chromium: process.env.CHROMIUM || '/usr/bin/chromium', gecko: process.env.GECKO || '/usr/bin/firefox' };
exports.URL = pathToFileURL(path.join(__dirname, '../../design/screens.html')).href;
exports.open = async (engine) => {
  if (!paths[engine]) throw Error('say chromium or gecko');
  return puppeteer.launch({ browser: engine === 'gecko' ? 'firefox' : 'chrome', executablePath: paths[engine], headless: true });
};
