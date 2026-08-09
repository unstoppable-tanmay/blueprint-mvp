import { GripVertical, Search } from "lucide-react";

export function LeftSidebar() {
  const nodeTypes = [
    { type: "input", label: "Text Input", description: "The starting prompt for the flow." },
    { type: "markdown", label: "Markdown File", description: "A Markdown instruction file for th..." },
  ];
  
  const agentTypes = [
    { type: "agent", label: "AI Agent", description: "Runs an LLM with tool calling." },
  ];
  
  const tools = [
    { type: "reddit", label: "Search Reddit", description: "Finds trending posts in a subred..." },
  ];
  
  const outputs = [
    { type: "output", label: "Formatted Output", description: "Renders the result as Markdown." },
  ];

  return (
    <aside className="w-64 border-r border-gray-200 bg-white flex flex-col h-full z-10 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-100 flex items-center gap-2 text-gray-500">
        <Search size={16} />
        <input 
          type="text" 
          placeholder="Search nodes..." 
          className="bg-transparent border-none outline-none w-full text-sm text-gray-700 placeholder:text-gray-400"
        />
      </div>
      
      <div className="flex-1 overflow-y-auto p-2">
        <Category title="Inputs" items={nodeTypes} />
        <Category title="Agent" items={agentTypes} />
        <Category title="Tools" items={tools} />
        <Category title="Output" items={outputs} />
      </div>
    </aside>
  );
}

function Category({ title, items }: { title: string, items: any[] }) {
  return (
    <div className="mb-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">{title}</h3>
      <div className="space-y-1">
        {items.map((item, idx) => (
          <div 
            key={idx} 
            className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-grab active:cursor-grabbing border border-transparent hover:border-gray-200 transition-all"
            draggable
          >
            <div className="mt-0.5 text-blue-500 bg-blue-50 p-1 rounded-md">
              <GripVertical size={14} />
            </div>
            <div>
              <div className="text-sm font-medium text-gray-800">{item.label}</div>
              <div className="text-xs text-gray-500 leading-tight mt-0.5">{item.description}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
