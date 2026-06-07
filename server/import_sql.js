/*
  import_sql.js
  Simple importer: reads an SQL file and executes it against a MySQL server using mysql2.
  Usage: set env vars DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, SQL_FILE (optional)
*/

const fs = require('fs').promises;
const mysql = require('mysql2/promise');

(async () => {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'clinic_link';
  const sqlFile = process.env.SQL_FILE || 'C:\\Users\\Administrator\\Desktop\\clinic_link_mysql_schema.sql';

  try {
    console.log(`Reading SQL file: ${sqlFile}`);
    const sql = await fs.readFile(sqlFile, 'utf8');

    const conn = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
    console.log(`Connected to MySQL ${host}:${port} as ${user}`);

    console.log(`Creating database if missing: ${dbName}`);
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await conn.query(`USE \`${dbName}\`;`);

    console.log('Executing SQL script...');
    await conn.query(sql);

    try {
      const [rows] = await conn.query('SELECT COUNT(*) AS c FROM clinic_social_links');
      console.log('clinic_social_links table exists, rows:', rows[0].c);
    } catch (e) {
      console.log('clinic_social_links table not found or query failed:', e.message || e);
    }

    console.log('SQL import completed successfully.');
    await conn.end();
  } catch (err) {
    console.error('Import failed:', err && err.message ? err.message : err);
    process.exit(1);
  }
})();
