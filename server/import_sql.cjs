/*
  import_sql.cjs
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
    let sql = await fs.readFile(sqlFile, 'utf8');

    // Normalize line endings
    sql = sql.replace(/\r\n/g, '\n');

    // Split SQL into top-level statements while handling custom DELIMITER blocks
    function splitStatementsWithDelimiters(sqlText) {
      const lines = sqlText.split(/\n/);
      const statements = [];
      let currentDelimiter = ';';
      let buffer = '';

      for (let rawLine of lines) {
        const trimmedLine = rawLine.trim();
        if (trimmedLine.startsWith('--') || trimmedLine.startsWith('#')) {
          continue;
        }
        if (trimmedLine.startsWith('/*') && !trimmedLine.startsWith('/*!')) {
          continue;
        }
        const line = rawLine;
        const delimMatch = line.match(/^\s*DELIMITER\s+(.+)\s*$/i);
        if (delimMatch) {
          currentDelimiter = delimMatch[1];
          continue;
        }

        buffer += line + '\n';

        if (currentDelimiter === ';') {
          // If buffer contains one or more semicolons, split them
          if (buffer.includes(';')) {
            const parts = buffer.split(';');
            for (let i = 0; i < parts.length - 1; i++) {
              const stmt = parts[i].trim();
              if (stmt) statements.push(stmt);
            }
            buffer = parts[parts.length - 1] + '\n';
          }
        } else {
          // Custom delimiter — wait until buffer ends with the delimiter
          if (buffer.trim().endsWith(currentDelimiter)) {
            const cleaned = buffer.trim();
            const stmt = cleaned.slice(0, cleaned.length - currentDelimiter.length).trim();
            if (stmt) statements.push(stmt);
            buffer = '';
          }
        }
      }
      if (buffer.trim()) statements.push(buffer.trim());
      return statements;
    }

    const conn = await mysql.createConnection({ host, port, user, password, multipleStatements: false });
    console.log(`Connected to MySQL ${host}:${port} as ${user}`);

    console.log(`Creating database if missing: ${dbName}`);
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await conn.query(`USE \`${dbName}\`;`);

    console.log('Parsing SQL into statements...');
    const statements = splitStatementsWithDelimiters(sql);
    console.log('Total statements to execute:', statements.length);

    console.log('Executing SQL script...');

    for (const st of statements) {
      const trimmed = st.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith('--') || trimmed.startsWith('#')) continue;
      if (trimmed.startsWith('/*') && !trimmed.startsWith('/*!')) continue;

      const stmt = trimmed.endsWith(';') ? trimmed : trimmed + ';';
      try {
        await conn.query(stmt);
      } catch (e) {
        const msg = String(e && (e.message || e));
        if (/already exists|Duplicate entry|ER_TABLE_EXISTS_ERROR|ER_DUP_ENTRY/i.test(msg)) {
          console.warn('Ignored error (exists/duplicate):', msg);
          continue;
        }
        console.error('Statement failed:', stmt.slice(0, 120));
        throw e;
      }
    }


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
