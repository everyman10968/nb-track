export default function Loading() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-5">
      <div className="skeleton mx-auto h-7 w-56" />
      <div className="skeleton aspect-[16/9]" />
      <div className="skeleton h-80" />
    </main>
  );
}
