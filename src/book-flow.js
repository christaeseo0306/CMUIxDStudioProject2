// Page indices are shared by the iPad controller and TV reader: cover, five pages, end.
export const bookPages = [
  {node:'501:3795',scene:0,captionAt:[932,716],crop:[-66.37,-38.93]},
  {node:'501:3806',scene:1,captionAt:[272,169],crop:[-53.91,-2.99]},
  {node:'501:3817',scene:1,caption:'But Kylie’s first try didn’t work.',captionAt:[275,730],crop:[-95.36,-32.4]},
  {node:'501:3828',scene:2,captionAt:[931,124],crop:[-70.75,-2.38]},
  {node:'501:3839',scene:3,captionAt:[931,124],crop:[-70.75,-2.38]}
];
export const BOOK_END = bookPages.length+1;
export const createBook = () => ({page:0,turnId:crypto.randomUUID(),direction:1,createdAt:new Date().toISOString()});
export const isBook = book => !!book&&Number.isInteger(book.page)&&book.page>=0&&book.page<=BOOK_END&&[1,-1].includes(book.direction)&&typeof book.turnId==='string'&&book.turnId.length>0&&book.turnId.length<=64&&typeof book.createdAt==='string'&&book.createdAt.length<=30&&Number.isFinite(Date.parse(book.createdAt));
export function turnBook(book,direction){
  if(!isBook(book)||![1,-1].includes(direction))return book;
  const page=Math.min(BOOK_END,Math.max(0,book.page+direction));
  return page===book.page?book:{...book,page,direction,turnId:crypto.randomUUID()};
}
export function reopenBook(book){return isBook(book)?{...book,page:0,direction:-1,turnId:crypto.randomUUID()}:createBook();}
export const bookPosition = book => book.page===0?'Cover':book.page===BOOK_END?'The End':`Page ${book.page} of ${bookPages.length}`;
