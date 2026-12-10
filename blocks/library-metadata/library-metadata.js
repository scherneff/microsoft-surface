/**
 * Block library sample labels (name, description): the Document Authoring Library panel reads
 * them from the page source. On the rendered page they stay hidden, wrapper included, so they
 * add no space under the sample.
 * @param {Element} block The library-metadata block
 */
export default function decorate(block) {
  const wrapper = block.closest('.library-metadata-wrapper');
  if (wrapper) wrapper.hidden = true;
  block.hidden = true;
}
