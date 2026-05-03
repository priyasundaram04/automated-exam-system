import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

const masked = (s) => s ? s.replace(/.(?=.{2})/g, '*') : '<empty>';
console.log('ENV DB_HOST=', process.env.DB_HOST || 'undefined');
console.log('ENV DB_USER=', process.env.DB_USER || 'undefined');
console.log('ENV DB_PASS=', masked(process.env.DB_PASS || process.env.DB_PASSWORD));
console.log('ENV DB_NAME=', process.env.DB_NAME || 'undefined');

const tryConnect = async (host) => {
  const cfg = {
    host,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'exam_system',
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    waitForConnections: true,
    connectionLimit: 2
  };
  console.log('\nTrying connection to', host, 'port', cfg.port);
  try{
    const pool = await mysql.createPool(cfg);
    const [rows] = await pool.query('SELECT 1 as ok');
    console.log('OK from', host, rows);
    await pool.end();
    return true;
  }catch(err){
    console.error('Error from host', host, ':');
    console.error('  code:', err.code);
    console.error('  errno:', err.errno);
    console.error('  sqlMessage:', err.sqlMessage || err.message);
    return false;
  }
};

(async function test(){
  const envHost = process.env.DB_HOST || 'localhost';
  // try env host, then 127.0.0.1, then localhost explicitly
  const hosts = Array.from(new Set([envHost, '127.0.0.1', 'localhost']));
  for (const h of hosts) {
    await tryConnect(h);
  }
})();