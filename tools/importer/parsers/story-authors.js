/* eslint-disable */
/* global WebImporter */
/**
 * Parser for story-authors.
 * Source: main#primaryArea > section > #hub-article-authors
 *   ul > li (one per contributor) > div > [div > p name, div > p bio] + ul > li > a (span label + arrow icon)
 * Block table: one row per contributor, one cell holding
 *   name paragraph, bio paragraph(s), and a list of profile links (text only, icon dropped).
 */
export default function parse(element, { document }) {
  const list = element.querySelector(':scope > ul') || element.querySelector('ul');
  const items = list ? [...list.children].filter((c) => c.tagName === 'LI') : [];
  const cells = [];

  items.forEach((item) => {
    const linkList = item.querySelector('ul');
    const paras = [...item.querySelectorAll('p')]
      .filter((p) => !(linkList && linkList.contains(p)))
      .filter((p) => p.textContent.trim() && !p.querySelector('p'));

    const content = [];
    paras.forEach((p) => {
      const np = document.createElement('p');
      np.innerHTML = p.innerHTML.trim();
      content.push(np);
    });

    const links = linkList ? [...linkList.querySelectorAll('a[href]')] : [];
    if (links.length) {
      const ul = document.createElement('ul');
      links.forEach((link) => {
        const label = (link.querySelector('span') || link).textContent.replace(/\s+/g, ' ').trim();
        if (!label) return;
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = link.getAttribute('href');
        a.textContent = label;
        li.append(a);
        ul.append(li);
      });
      if (ul.childElementCount) content.push(ul);
    }

    if (content.length) cells.push([content]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'story-authors', cells });
  element.replaceWith(block);
}
