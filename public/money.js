// One Tunisian dinar contains 1,000 millimes.
export const currency='TND'
export const money=value=>Number(value).toFixed(3)+' '+currency
export const validAmount=value=>Number.isFinite(value)&&value>=0&&value<=1e8&&Number(value.toFixed(3))===value
export const orderTotal=items=>items.reduce((sum,item)=>sum+Math.round(item.price*1000)*item.q,0)/1000
