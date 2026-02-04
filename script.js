// Wait for the page DOM to be fully loaded before executing the code
document.addEventListener('DOMContentLoaded', () => {

    // Main container for page content
    const mainContent = document.getElementById('main-content');

    // Navigation menu container
    const navContainer = document.getElementById('main-nav');

    // Initialize application
    init();

    /**
     * Primary initialization function
     */
    function init() {
        // Build menu from XML
        buildMenu();

        // Handle initial routing based on URL
        handleRouting();

        // Mobile menu toggle
        const toggle = document.querySelector('.mobile-menu-toggle');
        if (toggle) {
            toggle.addEventListener('click', () => {
                navContainer.classList.toggle('open');
            });
        }

        // Listen for back/forward browser navigation
        window.addEventListener('popstate', handleRouting);

        // Intercept all link clicks for SPA navigation
        interceptLinks();
    }

    /**
     * Global link interception for SPA behavior
     */
    function interceptLinks() {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (!link) return;

            const href = link.getAttribute('href');

            // Skip external or special links
            if (!href || href.startsWith('http') || href.startsWith('//') || href.startsWith('#') || href.startsWith('mailto:')) {
                return;
            }

            if (link.target === '_blank') return;

            e.preventDefault();

            // Extract slug from href
            const slug = href.replace(/^\//, '');

            console.log('Intercepted click:', slug);

            // Load page via JS
            window.loadPage(slug);

            // Close mobile menu
            if (navContainer.classList.contains('open')) {
                navContainer.classList.remove('open');
            }
        });
    }

    /**
     * Build navigation menu from XML
     */
    async function buildMenu() {
        try {
            const response = await fetch('art/main-nav.xml');
            if (!response.ok) throw new Error('Failed to load menu');

            const str = await response.text();
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(str, "text/xml");

            const ul = document.createElement('ul');
            const items = xmlDoc.querySelectorAll('item');

            items.forEach(item => {
                const name = getNodeValue(item, 'title');
                const slug = getNodeValue(item, 'slug');

                const li = document.createElement('li');
                const a = document.createElement('a');

                a.textContent = name;
                a.href = slug;
                a.dataset.slug = slug;

                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.loadPage(slug);
                    navContainer.classList.remove('open');
                });

                li.appendChild(a);
                ul.appendChild(li);
            });

            navContainer.innerHTML = '';
            navContainer.appendChild(ul);

            updateMenuState(getCurrentSlug());

        } catch (error) {
            console.error('Error building menu:', error);
            navContainer.innerHTML = '<p style="color:white">Menu Error</p>';
        }
    }

    /**
     * Routing handler
     */
    function handleRouting() {
        const slug = getCurrentSlug();
        loadPageInternal(slug, false);
    }

    /**
     * Determine current slug from URL
     */
    function getCurrentSlug() {
        let href = window.location.href;
        let base = document.baseURI;

        if (href.startsWith(base)) {
            let slug = href.substring(base.length);
            slug = slug.replace(/^index\.html/, '');
            slug = slug.split('?')[0];
            slug = slug.replace(/\/$/, "");
            return slug || 'main';
        }
        return 'main';
    }

    /**
     * Update menu active state
     */
    function updateMenuState(activeSlug) {
        const links = navContainer.querySelectorAll('a');
        links.forEach(link => {
            const linkSlug = link.dataset.slug || 'main';
            if (linkSlug === activeSlug) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    /**
     * Global page loader
     */
    window.loadPage = (slug) => {
        loadPageInternal(slug, true);
    };

    /**
     * Internal page loader with history support
     */
    async function loadPageInternal(slug, pushState = true) {
        if (!slug || slug === '/') slug = 'main';

        if (pushState) {
            // If main, push as root
            const urlPath = slug === 'main' ? '/' : slug;
            history.pushState({ slug }, '', urlPath);
        }

        mainContent.innerHTML = '<div class="loading">Loading...</div>';
        window.scrollTo(0, 0);

        const data = await fetchPageData(slug);

        if (data) {
            renderPage(data);
            updateMenuState(slug);
        } else {
            mainContent.innerHTML = `<h2>Error 404</h2><p>Page not found: ${slug}</p>`;
        }
    }

    /**
     * Fetch XML page data
     */
    async function fetchPageData(slug) {
        const targetUrl = `art/${slug}.xml`;
        try {
            const response = await fetch(targetUrl);
            if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
            const str = await response.text();

            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(str, "text/xml");

            const title = getNodeValue(xmlDoc, 'title');
            if (!title) throw new Error('Invalid XML: missing title');

            return {
                slug: getNodeValue(xmlDoc, 'slug'),
                title: title,
                menuName: getNodeValue(xmlDoc, 'menuName'),
                date: getNodeValue(xmlDoc, 'date'),
                description: getNodeValue(xmlDoc, 'description'),
                content: getNodeValue(xmlDoc, 'content')
            };
        } catch (error) {
            console.error('Error fetching page:', slug, error);
            mainContent.innerHTML = `<h2>Load Error</h2><p>${error.message}</p><p>URL: ${targetUrl}</p>`;
            return null;
        }
    }

    /**
     * Helper to get XML node text
     */
    function getNodeValue(xmlDoc, tagName) {
        const node = xmlDoc.querySelector(tagName);
        return node ? node.textContent : '';
    }

    /**
     * Render data to HTML
     */
    function renderPage(data) {
        document.title = data.title;

        // If it's a blog post, automatically add back link and wrapper
        if (data.slug && data.slug.startsWith('posts/')) {
            mainContent.innerHTML = `
                <div class="blog-post">
                    <a href="blog" class="back-link">← Back to Blog</a>
                    ${data.content}
                </div>
            `;
        } else {
            mainContent.innerHTML = data.content;
        }

        if (data.slug === 'blog') {
            loadBlogPosts();
        }

        if (data.slug === 'main' && window.initHeroSlider) {
            setTimeout(window.initHeroSlider, 0);
        }
    }

    /**
     * Load blog posts list from manifest
     */
    async function loadBlogPosts() {
        const container = document.getElementById('blog-posts-container');
        if (!container) return;

        try {
            const response = await fetch('art/posts/manifest.xml');
            if (!response.ok) throw new Error('Failed to load posts manifest');

            const str = await response.text();
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(str, "text/xml");

            const posts = xmlDoc.querySelectorAll('post');

            if (posts.length === 0) {
                container.innerHTML = '<p>No articles yet.</p>';
                return;
            }

            const listDiv = document.createElement('div');
            listDiv.className = 'blog-list';

            posts.forEach(post => {
                const title = getNodeValue(post, 'title');
                const slug = getNodeValue(post, 'slug');
                const date = getNodeValue(post, 'date');
                const preview = getNodeValue(post, 'description');

                const postItem = document.createElement('div');
                postItem.className = 'blog-item';

                const targetUrl = slug;

                postItem.innerHTML = `
                    <h3><a href="${targetUrl}" class="blog-link" data-slug="${slug}">${title}</a></h3>
                    <div class="blog-meta">${date}</div>
                    <p>${preview}</p>
                    <a href="${targetUrl}" class="btn-text blog-link" data-slug="${slug}">Read More &rarr;</a>
                `;

                listDiv.appendChild(postItem);
            });

            container.innerHTML = '';
            container.appendChild(listDiv);

            container.querySelectorAll('.blog-link').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const slug = link.dataset.slug;
                    console.log('Navigating to post:', slug);
                    window.loadPage(slug);
                });
            });

        } catch (error) {
            console.error('Error loading blog posts:', error);
            container.innerHTML = `<p style="color:red">Error loading news: ${error.message}</p>`;
        }
    }
});
