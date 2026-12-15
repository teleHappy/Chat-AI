export function ChatStatus({ message }: { message: string }) {
  return <div role="status" className="sr-only">{message}</div>;
}
