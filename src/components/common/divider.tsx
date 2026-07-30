export function Divider({ orientation = "vertical" }: { orientation?: "horizontal" | "vertical" }) {
  if (orientation === "horizontal") {
    return <div className="h-[1px] w-full bg-gray-200 my-2"></div>;
  }
  
  return (
    <div className="w-[1px] h-6 bg-gray-200 mx-2 self-center"></div>
  );
}
