export function ErrorText({ message }: Readonly<{ message: string | null }>) {
  if (message === null) return null;
  return (
    <p role="alert" className="text-sm text-accent">
      {message}
    </p>
  );
}
