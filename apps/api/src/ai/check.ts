import { checkGemini } from './provider.ts';
import { Problem } from '../config.ts';

try {
  console.log(JSON.stringify(await checkGemini(), null, 2));
} catch (error) {
  console.error(error instanceof Problem ? error.message : 'Gemini model listing failed. Check API access and network settings.');
  process.exitCode = 1;
}
