/* Counts new emails in a second Gmail inbox for the panel's email button.
   Claude's Gmail connector reads one account, so this small script, running in the other account,
   writes a number to a hidden "Mail" tab of the Second Brain sheet. It never reads or saves what an email says.
   Setup: open the sheet with the second Gmail account, choose Extensions > Apps Script, paste this, and run "start" once. */
function count() {
  const n = GmailApp.search('in:inbox is:unread newer_than:7d category:primary -category:purchases', 0, 50).length;
  const file = SpreadsheetApp.getActive();
  let tab = file.getSheetByName('Mail');
  if (!tab) { tab = file.insertSheet('Mail'); tab.hideSheet(); }
  tab.getRange('A1:B2').setNumberFormat('@').setValues([['New emails', 'Counted at'], [String(n), new Date().toISOString()]]);
}
function start() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('count').timeBased().everyMinutes(5).create();
  count();
}
