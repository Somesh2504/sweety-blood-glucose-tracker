const app = require('./app');
const { port } = require('./config');

app.listen(port, () => {
  console.log(`Sweety API listening on http://localhost:${port}`);
});
