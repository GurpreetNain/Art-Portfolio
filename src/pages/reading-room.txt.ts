// A plain list of the essay links this build knows about. The daily GitHub
// check compares it with the Substack feed and only asks for a rebuild when
// a new essay has appeared.
import substack from '../data/substack.json';

export const GET = () =>
  new Response(substack.posts.map((p) => p.url).join('\n') + '\n', {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
