// קו הורים של טוויסט - שרת לשלוחת API של ימות המשיח. ללא תלויות: node server.js
const http = require('http');
const { Q, R } = require('./data.json');
const PORT = process.env.PORT || 3000;
const NAMES = ['חום', 'סגול', 'כתום', 'טורקיז'];

// ימות המשיח לא מאפשר נקודה, מקף, פסיק, סימן שווה ואמפרסנד בתוך טקסט מוקרא
const clean = t => String(t).replace(/[.\-,=&:״"׳'\n]/g, ' ').replace(/\s+/g, ' ').trim();
const say = t => `id_list_message=t-${clean(t)}`;
const ask = (text, name, keys) => `read=t-${clean(text)}=${name},no,1,1,10,Number,no,no,no,${keys}`;
const end = text => `${say(text)}&go_to_folder=hangup`;

const OPENING = 'שלום וברוכים הבאים לקו ההורים של טוויסט. בשיחה הקצרה הזו נשמע כמה מצבים מהחיים, ובכל מצב תבחרו את התיאור הקרוב ביותר לילד שלכם. אין תשובה נכונה, ואין צבע טוב או רע. הצבע הוא נטייה ולא הגדרה, והתוצאה אינה אבחון. נתחיל.';
const CLOSING = 'תודה שהקשבתם. בכל משפחה כל אחד אחרת, וזה בדיוק מה שמשחק משפחה אחת כל אחד אחרת של טוויסט עוזר לגלות, ביחד, בכיף. לילד נוסף חייגו שוב.';

function questionText(i) {
  const q = Q[i];
  const opts = q[1].map((o, j) => `לתשובה ${j + 1}: ${o}`).join('. ');
  return `שאלה ${i + 1}. ${q[0]}. ${opts}`;
}

function result(params) {
  const count = [0, 0, 0, 0];
  for (let i = 1; i <= Q.length; i++) {
    const d = parseInt(params['Q' + i], 10);
    if (d >= 1 && d <= 4) count[d - 1]++;
  }
  const max = Math.max(...count);
  const top = count.map((c, i) => (c === max ? i : -1)).filter(i => i >= 0);
  const part = i => `${R[i][1]} ${R[i][2]} ${R[i][3]}`;
  let msg;
  if (top.length === 1) {
    msg = `הצבע המוביל של הילד שלכם הוא ${NAMES[top[0]]}. ${part(top[0])} זו נטייה ולא הגדרה.`;
  } else {
    msg = 'שני צבעים קרובים אצל הילד שלכם. ' + top.map(i => `הצבע ${NAMES[i]}. ${part(i)}`).join(' ') + ' זו נטייה ולא הגדרה.';
  }
  return `${msg} ${CLOSING}`;
}

function handle(params) {
  // ימות המשיח שולח בכל בקשה את כל ההקשות הקודמות, לכן השרת לא שומר מצב
  for (let i = 1; i <= Q.length; i++) {
    if (params['Q' + i] === undefined) {
      const text = (i === 1 ? OPENING + ' ' : '') + questionText(i - 1);
      return ask(text, 'Q' + i, '1234');
    }
  }
  return end(result(params));
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const params = Object.fromEntries(url.searchParams);
  let out;
  try { out = handle(params); } catch (e) { out = end('אירעה תקלה. נסו שוב מאוחר יותר.'); console.error(e); }
  console.log(params.ApiCallId || '-', '->', out.slice(0, 80));
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(out);
}).listen(PORT, () => console.log('listening on ' + PORT));
