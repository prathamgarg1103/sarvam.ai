// One of Nani's lines in a drafted language. The address changes with the text, so an old recording is never played.
import { connect } from '../../../../../src/server/sarvam.ts';
import { voice } from '../../../../../src/server/voice.ts';

export const maxDuration = 20;
export async function GET(request: Request, { params }: { params: Promise<{ lang: string; line: string }> }) {
  const { lang, line } = await params;
  return voice(lang, line, new URL(request.url).search, connect(process.env.SARVAM_API_KEY));
}
