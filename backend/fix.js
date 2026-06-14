const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./sales_analytics.db');

db.run(
  "UPDATE users SET password_hash = ? WHERE username = 'admin'",
  ['$2a$10$B4dIzQ0n4KeBOw2tk3r5Ru09wsyL5E93hw3iJ5aKAFTxMwMUqhLqi'],
  function (err) {
    if (err) {
      console.error(err);
    } else {
      console.log('Admin password updated successfully');
    }
    db.close();
  }
);