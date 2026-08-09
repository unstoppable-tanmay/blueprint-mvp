import { Moon, User } from "lucide-react";

export function TopHeader() {
  return (
    <header className="flex h-14 fixed w-full pointer-events-none items-center justify-between px-4 z-50">
      <div className="flex items-center space-x-2">
        <div className="ml-2 flex items-center pointer-events-auto">
          <span className="font-semibold text-gray-800">Blueprint</span>
        </div>
      </div>

      <div className="flex items-center space-x-3 pointer-events-auto">
        <button className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors">
          <Moon size={18} />
        </button>
        <button className="flex items-center justify-center pointer-events-auto h-8 w-8 rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors overflow-hidden border border-blue-200">
          <User size={16} />
        </button>
      </div>
    </header>
  );
}
