// The hook JSON the host writes on stdin. Its UTF-8 bytes can arrive split
// across chunks, so they are decoded once, whole.

export async function readStdin(stream = process.stdin) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  return Buffer.concat(chunks).toString('utf8');
}
