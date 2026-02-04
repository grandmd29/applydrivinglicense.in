const fs = require('fs');
const path = require('path');

const POSTS_DIR = path.join(__dirname, 'art', 'posts');
const MANIFEST_PATH = path.join(POSTS_DIR, 'manifest.xml');

function extractValue(content, tag) {
    const regex = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i');
    const match = content.match(regex);
    return match ? match[1].trim() : '';
}

function generateManifest() {
    console.log('Scanning for blog posts in:', POSTS_DIR);

    if (!fs.existsSync(POSTS_DIR)) {
        console.error('Error: art/posts directory not found!');
        return;
    }

    const files = fs.readdirSync(POSTS_DIR);
    const xmlFiles = files.filter(f => f.endsWith('.xml') && f !== 'manifest.xml');

    const posts = [];

    xmlFiles.forEach(file => {
        const filePath = path.join(POSTS_DIR, file);
        const content = fs.readFileSync(filePath, 'utf8');

        // Extract metadata from XML using simple regex (avoids dependencies like jsdom)
        const title = extractValue(content, 'title');
        const slug = extractValue(content, 'slug');
        const date = extractValue(content, 'date') || '01.01.2024'; // Fallback date
        const description = extractValue(content, 'description');

        if (title && slug) {
            posts.push({ title, slug, date, description });
        }
    });

    // Sort by date descending (assuming DD.MM.YYYY format)
    posts.sort((a, b) => {
        const [da, ma, ya] = a.date.split('.').map(Number);
        const [db, mb, yb] = b.date.split('.').map(Number);
        return new Date(yb, mb - 1, db) - new Date(ya, ma - 1, da);
    });

    let xml = '<posts>\n';
    posts.forEach(post => {
        // Escape & for XML safety
        const safeTitle = post.title.replace(/&/g, '&amp;');
        const safeDesc = post.description.replace(/&/g, '&amp;');

        xml += '    <post>\n';
        xml += `        <slug>${post.slug}</slug>\n`;
        xml += `        <title>${safeTitle}</title>\n`;
        xml += `        <date>${post.date}</date>\n`;
        xml += `        <description>${safeDesc}</description>\n`;
        xml += '    </post>\n';
    });
    xml += '</posts>';

    fs.writeFileSync(MANIFEST_PATH, xml, 'utf8');
    console.log(`Success! manifest.xml generated with ${posts.length} posts.`);
}

generateManifest();
