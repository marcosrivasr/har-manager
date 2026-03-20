import { useRef, useState, type DragEvent } from "react";

type ImportDropzoneProps = {
  disabled?: boolean;
  onFileSelected: (file: File) => void;
};

export const ImportDropzone = ({ disabled, onFileSelected }: ImportDropzoneProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }

    onFileSelected(files[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  return (
    <div
      className={`dropzone ${isDragging ? "is-dragging" : ""} ${disabled ? "is-disabled" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) {
          setIsDragging(true);
        }
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".har,application/json"
        hidden
        disabled={disabled}
        onChange={(event) => handleFiles(event.target.files)}
      />
      <p className="eyebrow">Browser-first HAR inspection</p>
      <h1>Open a HAR file once. Keep it ready in a tab.</h1>
      <p className="dropzone-copy">
        Drag a `.har` file here or choose one from disk. Imported files are stored locally in your browser.
      </p>
      <button className="primary-button" type="button" disabled={disabled}>
        Choose HAR file
      </button>
    </div>
  );
};
