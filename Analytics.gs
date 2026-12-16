function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('book', book.getId());
  const log = book.getSheetByName('Events') || book.insertSheet('Events');
  if (!log.getLastRow()) log.appendRow(['Received','Visit ID','Event','Project','Visitor','Device','Browser','OS','Source','Country','City','Visible seconds']);
  log.setFrozenRows(1);
  log.setColumnWidth(1, 170);
  log.setColumnWidth(2, 285);
  const dash = book.getSheetByName('Dashboard') || book.insertSheet('Dashboard', 0);
  dash.getRange('A1:B7').setValues([
    ['Portfolio activity','Total'],
    ['Page visits','=COUNTIF(Events!C2:C,"Visit")'],
    ['Returning visits','=COUNTIF(Events!E2:E,"Returning")'],
    ['Resume previews','=COUNTIF(Events!C2:C,"Resume preview")'],
    ['Download clicks','=COUNTIF(Events!C2:C,"Download")'],
    ['PDF opens','=COUNTIF(Events!C2:C,"Open PDF")'],
    ['Visible minutes','=ROUND(SUM(Events!L2:L)/60,1)']
  ]);
  [['A10','D','Preview','Project previews'],['D10','D','Project link','Project clicks'],
   ['G10','J','Location','Country'],['J10','I','Visit','Source']].forEach(([cell,col,event,title]) => {
    dash.getRange(cell).setFormula(`=IFERROR(QUERY(Events!A2:L,"select ${col}, count(C) where C = '${event}' and ${col} is not null group by ${col} order by count(C) desc label ${col} '${title}', count(C) 'Count'",0),"${title} (no data)")`);
  });
  [1,4,7,10].forEach(i => dash.setColumnWidth(i,245));
  dash.getRangeList(['A1:B1','A10:B10','D10:E10','G10:H10','J10:K10']).setBackground('#154454').setFontColor('#ffffff').setFontWeight('bold');
}

function doPost(e) {
  const raw = e.postData.contents;
  if (raw.length > 2048) throw Error('Too large');
  const data = JSON.parse(raw);
  const events = ['Visit','Location','Time','Preview','Project link','Resume preview','Open PDF','Download'];
  if (!events.includes(data.event) || typeof data.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(data.id)) throw Error('Invalid event');
  const clean = v => typeof v === 'string' && /^[\p{L}\p{N}]/u.test(v) ? v.slice(0,120) : '';
  const visit = data.event === 'Visit';
  const location = data.event === 'Location';
  const row = [new Date(),data.id,data.event,
    ['Preview','Project link'].includes(data.event) ? clean(data.project) : '',
    ...['visitor','device','browser','os','source'].map(k => visit ? clean(data[k]) : ''),
    location ? clean(data.country) : '', location ? clean(data.city) : '',
    data.event === 'Time' && Number.isInteger(data.seconds) ? Math.min(86400,Math.max(0,data.seconds)) : ''];
  const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('book'));
  book.getSheetByName('Events').appendRow(row);
  return ContentService.createTextOutput('ok');
}
