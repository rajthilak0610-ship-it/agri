import { speak } from "../services/ttsService.js";

export function speakMessage(text, language) {
  return speak(text, language);
}
