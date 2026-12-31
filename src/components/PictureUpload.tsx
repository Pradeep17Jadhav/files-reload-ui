import { useRef, useState } from "react";
import { FileUpload } from "uireload/components/file-upload";
import { errorCode, type ErrorCode } from "../lib/errors";
import { ACCEPT } from "../lib/fileType";
import { readablePicture } from "../lib/pictures";
import { T } from "../text/en";

/** One picture that goes into the work, such as a logo. It comes ready for the workers. */
export function PictureUpload({ onPicture, prompt = T.picture.choose }: { onPicture(picture: Blob | null): void; prompt?: string }) {
  const [chosen, setChosen] = useState<File | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  /** The one that was asked for last. Another one before it can be read later, and must not win. */
  const latest = useRef<File | null>(null);
  const choose = async (file: File) => {
    latest.current = file;
    try {
      const picture = await readablePicture(file);
      if (latest.current !== file) return;
      onPicture(picture);
      setChosen(file);
      setError(null);
    } catch (problem) {
      if (latest.current === file) setError(errorCode(problem));
    }
  };
  const remove = () => {
    latest.current = null;
    setChosen(null);
    onPicture(null);
  };
  return (
    <FileUpload variant="button" accept={ACCEPT.image} prompt={prompt} invalid={!!error} helperText={error ? T.errors[error] : undefined}
      value={chosen ? [{ id: "picture", name: chosen.name, size: chosen.size, type: chosen.type, file: chosen }] : []}
      onFilesAdd={([file]) => void choose(file!)} onRemove={remove} />
  );
}
