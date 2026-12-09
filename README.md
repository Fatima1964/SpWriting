# Paragraph Studio

Twelve self-paced paragraph-writing missions for Grade 6 ESL. Students brainstorm, plan, draft, revise, edit, and publish. Each lesson includes a model, two guided practice questions, an exit ticket, and a quick quiz. Teachers assess exit tickets before releasing independent work and review each finished paragraph.

## Classroom

Preview the first lesson without a classroom account. Set up the teacher account from Teacher sign in, then use Class roster to add students. Student drafts, submissions, and feedback are saved in the classroom database. Teachers can download each complete lesson as a PowerPoint.

## Netlify

Import this repository. The included netlify.toml builds the static site and routes the classroom API to a Netlify Function. Use Node 22.13 or later. Run database/schema.sql in a new dedicated PostgreSQL database. Set DATABASE_URL to the pooled TLS-enabled database URL and TEACHER_SETUP_CODE to a private phrase of at least 12 characters in the Functions environment, then deploy. The public sample works before the database is connected.

## Development

Run npm install, npm test, and npm run build. Run npm run dev for an isolated local preview with SQLite. Set TEACHER_SETUP_CODE in the environment to test the teacher workflow. Do not use the development server to host a classroom.
