// A photo of a recipe, or somebody telling it. See src/server/recipe.ts.
import { dailyLimits } from '../../../src/server/limits.ts';
import { recipe } from '../../../src/server/recipe.ts';
import { connect } from '../../../src/server/sarvam.ts';

export const maxDuration = 60;
// a page costs more than a sentence, so it has a smaller total of its own
const limits = dailyLimits(400);
export const POST = (request: Request) => recipe(request, { sarvam: connect(process.env.SARVAM_API_KEY), limits, now: Date.now });
