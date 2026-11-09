const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'squish-cosmos-site', 'play', 'three.min.js'), 'utf8');
const game = fs.readFileSync(path.join(__dirname, 'src', 'game.js'), 'utf8');
const shell = fs.readFileSync(path.join(__dirname, 'src', 'shell.html'), 'utf8');
for (const [name, src] of [['three', three], ['game', game]]) {
  if (src.includes('</script')) throw new Error(name + ' source contains </script');
}
const html = shell
  .replace('<!--THREE-->', () => '<script>\n' + three + '\n</script>')
  .replace('<!--GAME-->', () => '<script>\n' + game + '\n</script>');
const out = path.join(__dirname, 'star-nursery.html');
fs.writeFileSync(out, html);
console.log('built ' + out + ' (' + html.length + ' bytes)');
