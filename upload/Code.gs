/**
 * MIPVU annotation drop box — Google Apps Script web app.
 *
 * Receives label batches from the annotation page and writes one file per
 * annotator per task into a Drive folder. Each upload carries everything the
 * annotator has done so far, so the file is replaced rather than appended to:
 * a dropped or duplicated upload cannot corrupt it, and the newest one always
 * wins.
 *
 * SETUP — five steps, about ten minutes.
 *
 *  1. In Drive, make a folder for the results. Open it and copy the id out of
 *     the address bar: drive.google.com/drive/folders/THIS_PART
 *
 *  2. Go to script.google.com, New project, and paste this file over whatever
 *     is there. Rename the project to something you'll recognise.
 *
 *  3. Fill in FOLDER_ID and SECRET below. For SECRET use a long random string
 *     — mash the keyboard for 30 characters. It must match UPLOAD_KEY in the
 *     annotation page exactly.
 *
 *  4. Deploy > New deployment > type "Web app".
 *       Execute as:      Me
 *       Who has access:  Anyone
 *     Authorise when asked. Google will warn that the app is unverified
 *     because you wrote it yourself; choose Advanced, then Go to <project>.
 *     Copy the /exec URL it gives you.
 *
 *  5. Put that URL into UPLOAD_URL in the annotation page, push, done.
 *
 * ON "ANYONE" ACCESS. The endpoint has to be reachable without a Google
 * account, because the annotators have not got one in the browser they use.
 * SECRET lives in the page source, so anyone who opens the page can read it;
 * it stops crawlers and accidents, not a determined person. What that person
 * could do is bounded on purpose: this script only ever writes text files into
 * the one folder you name, never reads or deletes anything, and refuses a
 * payload over MAX_LABELS. The worst case is junk files in that folder, which
 * you would see immediately in the progress view. Keep the folder separate
 * from the rest of your Drive and this is a small, contained risk. If it ever
 * does get abused, change SECRET in both places and redeploy.
 *
 * PROGRESS. Open the /exec URL with ?key=YOUR_SECRET in a browser to see who
 * has sent what and when.
 */

var FOLDER_ID  = 'PASTE_FOLDER_ID_HERE';
var SECRET     = 'PASTE_A_LONG_RANDOM_STRING_HERE';
var MAX_LABELS = 5000;

// Optional, and worth filling in. Left empty, any name is accepted. Listed,
// only these names can write, so the endpoint can no longer be used to create
// arbitrary files even by someone who has read SECRET out of the page. Use the
// names your annotators actually type, spelled exactly, case ignored.
var ALLOWED = [];   // e.g. ['AF2', 'Dokutah', 'Kirito', 'fadlan']

function allowed_(name) {
  if (!ALLOWED.length) return true;
  var n = String(name || '').toLowerCase();
  for (var i = 0; i < ALLOWED.length; i++) {
    if (String(ALLOWED[i]).toLowerCase() === n) return true;
  }
  return false;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function safeName_(s) {
  var n = String(s || 'anon').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40);
  return n || 'anon';
}

function stemFor_(ds) {
  if (ds === 'correct')  return 'corrected';
  if (ds === 'practice') return 'practice';
  if (ds === 'tiebreak') return 'tiebreak';
  return 'gold';
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({status: 'error', error: 'badan kosong'});
    }
    var p = JSON.parse(e.postData.contents);

    if (p.key !== SECRET)        return json_({status: 'error', error: 'kunci salah'});
    if (!allowed_(p.annotator))  return json_({status: 'error', error: 'nama tidak dikenal'});

    var labels = p.labels;
    if (!labels || !labels.length)   return json_({status: 'error', error: 'tidak ada label'});
    if (labels.length > MAX_LABELS)  return json_({status: 'error', error: 'terlalu banyak label'});

    var name = safeName_(p.annotator);
    var file = stemFor_(p.dataset) + '_' + name + '.jsonl';
    var body = labels.map(function (r) { return JSON.stringify(r); }).join('\n');

    // One lock per annotator, so two tabs of the same person cannot interleave
    // a read and a write on the same file.
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var folder = DriveApp.getFolderById(FOLDER_ID);
      var found  = folder.getFilesByName(file);
      if (found.hasNext()) {
        var f = found.next();
        // Never let a short payload replace a longer one already banked: a
        // stale tab resuming an old session would otherwise erase newer work.
        var had = countIn_(f);
        if (labels.length < had) {
          return json_({status: 'ok', file: file, saved: had, note: 'kiriman lebih pendek diabaikan'});
        }
        f.setContent(body);
      } else {
        folder.createFile(file, body, MimeType.PLAIN_TEXT);
      }
    } finally {
      lock.releaseLock();
    }

    return json_({status: 'ok', file: file, saved: labels.length});

  } catch (err) {
    return json_({status: 'error', error: String(err)});
  }
}

function countIn_(file) {
  try {
    return (file.getBlob().getDataAsString() || '').split('\n').filter(String).length;
  } catch (x) { return 0; }
}

function doGet(e) {
  var key = e && e.parameter ? e.parameter.key : '';
  if (key !== SECRET) {
    return HtmlService.createHtmlOutput('<p style="font:14px sans-serif">Tidak tersedia.</p>');
  }

  // Confirmation channel. The page cannot read the reply to its POST, because
  // the redirect this service answers with carries no CORS headers, so instead
  // it asks here how many labels are now stored and compares with what it sent.
  // Served as JavaScript, which <script> can load across origins.
  if (e.parameter.callback && e.parameter.count) {
    var cb = String(e.parameter.callback);
    if (!/^__mipvu_cb_[A-Za-z0-9]+$/.test(cb)) {       // never echo arbitrary text back as code
      return ContentService.createTextOutput('').setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    var want = stemFor_(e.parameter.ds) + '_' + safeName_(e.parameter.count) + '.jsonl';
    var hits = DriveApp.getFolderById(FOLDER_ID).getFilesByName(want);
    var n    = hits.hasNext() ? countIn_(hits.next()) : 0;
    return ContentService
      .createTextOutput(cb + '(' + JSON.stringify({n: n, file: want}) + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  var folder = DriveApp.getFolderById(FOLDER_ID);
  var files  = folder.getFiles();
  var rows   = [];
  while (files.hasNext()) {
    var f = files.next();
    rows.push({name: f.getName(), n: countIn_(f), when: f.getLastUpdated()});
  }
  rows.sort(function (a, b) { return b.when - a.when; });

  var tz = Session.getScriptTimeZone();
  var html =
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>body{font:14px/1.5 -apple-system,system-ui,sans-serif;margin:24px;color:#1a1a19}' +
    'h1{font-size:17px;margin:0 0 2px}p.s{color:#77766f;margin:0 0 18px;font-size:13px}' +
    'table{border-collapse:collapse;width:100%;max-width:620px}' +
    'th,td{text-align:left;padding:7px 10px;border-bottom:1px solid #e6e5df}' +
    'th{font-size:12px;text-transform:uppercase;letter-spacing:.4px;color:#77766f}' +
    'td.n{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}' +
    'td.w{color:#77766f;font-size:13px}</style>' +
    '<h1>Kemajuan anotasi</h1><p class="s">Diperbarui ' +
    Utilities.formatDate(new Date(), tz, 'd MMM yyyy, HH:mm') + '</p>';

  if (!rows.length) {
    html += '<p>Belum ada kiriman.</p>';
  } else {
    html += '<table><tr><th>Berkas</th><th style="text-align:right">Butir</th><th>Terakhir</th></tr>';
    for (var i = 0; i < rows.length; i++) {
      html += '<tr><td>' + rows[i].name + '</td><td class="n">' + rows[i].n +
              '</td><td class="w">' +
              Utilities.formatDate(rows[i].when, tz, 'd MMM, HH:mm') + '</td></tr>';
    }
    html += '</table>';
  }
  return HtmlService.createHtmlOutput(html);
}
