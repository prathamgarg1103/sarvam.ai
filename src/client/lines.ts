// Our server answers with lines of JSON. This reads each one as soon as it is whole.
export async function* readLines<T>(r: Response): AsyncGenerator<T> {
  if (!r.body) return;
  const reader = r.body.getReader(), letters = new TextDecoder();
  let rest = '';
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    const lines = (rest + letters.decode(part.value, { stream: true })).split('\n');
    rest = lines.pop()!;
    for (const l of lines) if (l) yield JSON.parse(l) as T;
  }
}
