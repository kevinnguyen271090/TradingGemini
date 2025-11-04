
import React from 'react';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const lines = content.split('\n');

  const renderLine = (line: string, index: number) => {
    // Bold text with **text**
    line = line.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-teal-300">$1</strong>');
    
    // Headings
    if (line.startsWith('### ')) {
      return <h3 key={index} className="text-lg font-semibold mt-4 mb-2 text-purple-300" dangerouslySetInnerHTML={{ __html: line.substring(4) }} />;
    }
    if (line.startsWith('## ')) {
      return <h2 key={index} className="text-xl font-bold mt-6 mb-3 text-purple-400" dangerouslySetInnerHTML={{ __html: line.substring(3) }} />;
    }
    if (line.startsWith('# ')) {
      return <h1 key={index} className="text-2xl font-bold mt-8 mb-4 text-purple-400" dangerouslySetInnerHTML={{ __html: line.substring(2) }} />;
    }

    // List items
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return <li key={index} className="ml-5 list-disc" dangerouslySetInnerHTML={{ __html: line.substring(2) }} />;
    }

    // Paragraphs
    if (line.trim() === '') {
      return <br key={index} />;
    }
    
    return <p key={index} className="mb-2" dangerouslySetInnerHTML={{ __html: line }} />;
  };

  return <div className="text-gray-300 leading-relaxed">{lines.map(renderLine)}</div>;
};

export default MarkdownRenderer;
   