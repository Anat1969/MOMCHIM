// Single entry point the pages talk to.
import { entities, uploadFile } from "./supabase";
import { invokeLLM, extractText, composeOutput, illustrationFor } from "./llm";

export { entities, getFile, isStoredFileUrl, onSaveState } from "./supabase";
export { composeOutput } from "./llm";

export const api = {
  entities,
  integrations: {
    Core: {
      InvokeLLM: invokeLLM,
      UploadFile: ({ file }) => uploadFile(file),
      ExtractDataFromUploadedFile: extractText,
      ComposeOutput: composeOutput,
      Illustrate: illustrationFor,
    },
  },
};
