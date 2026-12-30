import { useState } from "react";
import { FileUpload } from "uireload/components/file-upload";
import { errorCode, type ErrorCode } from "../lib/errors";
import { ACCEPT } from "../lib/fileType";
import { readablePicture } from "../lib/pictures";
import { T } from "../text/en";

/** One picture that goes into the work, such as a logo. It comes ready for the workers. */
export function PictureUpload({ onPicture, prompt = T.picture.choose }: { onPicture(picture: Blob | null): void; prompt?: string }) {
  const [chosen, setChosen] = useState<File | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const choose = async (file: File) => {
    try {
      onPicture(await readablePicture(file));
      setChosen(file);
      setError(null);
    } catch (problem) {
      setError(errorCode(problem));
    }
  };
  return (
    <FileUpload variant="button" accept={ACCEPT.image} prompt={prompt} invalid={!!error} helperText={error ? T.errors[error] : undefined}
      value={chosen ? [{ id: "picture", name: chosen.name, size: chosen.size, type: chosen.type, file: chosen }] : []}
      onFilesAdd={([file]) => void choose(file!)} onRemove={() => { setChosen(null); onPicture(null); }} />
  );
}
