
import fs from 'fs/promises';
import matter from 'gray-matter';
import path from 'path';

const EXTERNALS_DIR = path.join(process.cwd(), 'content', 'externals');
const CLIPS_FILE = path.join(process.cwd(), 'content', 'clips.md');

interface ExternalItem {
  slug: string;
  alias: string;
  source?: string;
  date?: string;
}

async function main() {
  try {
    // 1. Read all files in content/externals
    const files = await fs.readdir(EXTERNALS_DIR);
    const externals: ExternalItem[] = [];

    for (const file of files) {
      if (!file.endsWith('.md')) continue;

      const filePath = path.join(EXTERNALS_DIR, file);
      const content = await fs.readFile(filePath, 'utf-8');
      const { data } = matter(content);

      if (data.source) {
        externals.push({
          slug: `externals/${file.replace('.md', '')}`,
          alias: data.alias ?? data.title ?? file.replace('.md', ''),
          source: data.source,
          date: data.date ? new Date(data.date).toISOString() : undefined,
        });
      }
    }

    // 2. Sort by date descending
    externals.sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0;
        const dateB = b.date ? new Date(b.date).getTime() : 0;
        return dateB - dateA;
    });

    // 3. Read content/clips.md
    const clipsContent = await fs.readFile(CLIPS_FILE, 'utf-8');
    const clipsMatter = matter(clipsContent);

    // 4. Generate new body
    let newContent = '';
    
    const parts = clipsContent.split(/^---$/m);
    
    let frontmatterRaw = '';
    let bodyStart = 0;

    const match = clipsContent.match(/^---\n([\s\S]*?)\n---\n/);
    if (match) {
        frontmatterRaw = match[0];
    } else {
         // Fallback logic
    }


    if (externals.length > 0) {
        for (const item of externals) {
            newContent += `- [${item.alias}](${item.source})`;
            if (item.date) {
                const d = new Date(item.date);
                const year = d.getFullYear().toString().slice(-2);
                const month = (d.getMonth() + 1).toString().padStart(2, '0');
                const day = d.getDate().toString().padStart(2, '0');
                const dateStr = `${year}. ${month}. ${day}.`;
                newContent += ` ${dateStr}`;
            }
            newContent += `\n`;
        }
    }

    let properFileContent = '';
    if (match) {
        properFileContent = match[0] + '\n' + newContent;
    } else {
        const first = clipsContent.indexOf('---');
        const second = clipsContent.indexOf('---', first + 3);
        
        if (first !== -1 && second !== -1) {
            frontmatterRaw = clipsContent.substring(0, second + 3);
            properFileContent = frontmatterRaw + '\n\n' + newContent;
        } else {
             properFileContent = clipsContent.trim() + '\n\n' + newContent; 
             properFileContent = clipsContent.substring(0, second + 3) + '\n\n' + newContent;
        }
    }

    await fs.writeFile(CLIPS_FILE, properFileContent, 'utf-8');
    console.log(`Successfully updated ${CLIPS_FILE} with ${externals.length} items.`);

  } catch (error) {
    console.error('Error updating clips:', error);
    process.exit(1);
  }
}

main();
