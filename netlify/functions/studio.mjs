import pg from 'pg';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { handle } from '../../server/classroom.mjs';

let pool;

export default async function studio(request, context) {
  if (!process.env.DATABASE_URL) {
    const action = new URL(request.url).searchParams.get('action') || 'session';
    if (request.method === 'GET' && action === 'session') {
      return Response.json(
        { user: null, initialized: false, setup: false, classroomReady: false },
        { headers: { 'Cache-Control': 'private, no-store' } },
      );
    }
    return Response.json(
      { error: 'The teacher needs to connect the classroom database before sign-in.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  pool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 2,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
    allowExitOnIdle: true,
  });
  const query = async (sql, values = []) => {
    let index = 0;
    const statement = sql.replace(/\?/g, () => '$' + ++index);
    const result = await pool.query(statement, values);
    return result.rows;
  };
  return handle(request, query, {
    setupCode: process.env.TEACHER_SETUP_CODE,
    client: context.ip || 'classroom',
    download: id => readFile(path.join(process.cwd(), 'server/decks', id+'.pptx')),
  });
}

export const config = { path: '/api/studio' };

