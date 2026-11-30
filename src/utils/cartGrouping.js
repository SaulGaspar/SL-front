export function cartItemKey(item) {
  const id=item?.id ?? item?.product_id ?? item?.producto_id;
  if(id==null||String(id).trim()==="")return null;
  const option=value=>String(value||"Único").trim().normalize("NFC").toLocaleLowerCase("es");
  return JSON.stringify([String(id),option(item.size||item.talla),option(item.color)]);
}

export function groupCartItems(items) {
  if(!Array.isArray(items))return [];
  const grouped=[],positions=new Map();
  for(const item of items){
    if(!item||typeof item!=="object")continue;
    const rawQuantity=Number(item.qty ?? item.cantidad ?? 1);
    const qty=Number.isSafeInteger(rawQuantity)&&rawQuantity>0?rawQuantity:1;
    const key=cartItemKey(item);
    if(key!=null&&positions.has(key)){
      const previous=grouped[positions.get(key)];previous.qty+=qty;
      if('cantidad' in previous)previous.cantidad=previous.qty;
    }else{
      if(key!=null)positions.set(key,grouped.length);
      grouped.push({...item,qty,...('cantidad' in item?{cantidad:qty}:{})});
    }
  }
  return grouped;
}
