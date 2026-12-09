// แสดงทันทีที่กดเมนู ระหว่างรอข้อมูลจาก server
export default function Loading() {
  return (
    <div className="space-y-5">
      <div className="skeleton h-8 w-48" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24" />
        ))}
      </div>
      <div className="skeleton h-72" />
    </div>
  );
}
