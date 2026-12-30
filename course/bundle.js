// node bundle.js: index.html + lessons.js + lang.js + fonts -> one file that opens without a server.
const fs = require('fs'), at = f => __dirname + '/' + f;
fs.writeFileSync(at('fm1-course.html'), fs.readFileSync(at('index.html'), 'utf8')
  .replace(/url\(([\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(at(f), 'base64')})`)
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_, f) => `<script>\n${fs.readFileSync(at(f), 'utf8')}</script>`));
