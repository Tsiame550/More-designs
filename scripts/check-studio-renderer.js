'use strict';
require('dotenv').config();
(async()=>{let browser;try{browser=await require('../src/lib/studioBrowser').launchStudioBrowser();console.log('Studio renderer ready: '+browser.version());}catch(error){console.error(error.message);process.exitCode=1;}finally{if(browser)await browser.close();}})();
