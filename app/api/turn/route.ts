// What the child says goes in here. The Sarvam key stays on this side.
import { dailyLimits } from '../../../src/server/limits.ts';
import { connect } from '../../../src/server/sarvam.ts';
import { ready, turn } from '../../../src/server/turn.ts';

// seconds: hearing, writing twice at most, and deciding, each with its own limit
export const maxDuration = 40;

const most = Number(process.env.NANI_TURNS_A_DAY || 3000), limits = dailyLimits(Number.isFinite(most) ? most : 3000);

export const GET = () => ready(process.env.SARVAM_API_KEY);
export const POST = (request: Request) => turn(request, { sarvam: connect(process.env.SARVAM_API_KEY), limits, now: Date.now });
