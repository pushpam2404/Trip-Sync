/** Devanagari for towns that come up often. Others show only the name as typed. */
const DEVANAGARI = new Map([
  ['agra', 'आगरा'],
  ['alibaug', 'अलिबाग'],
  ['bengaluru', 'बेंगलुरु'],
  ['chennai', 'चेन्नई'],
  ['coorg', 'कूर्ग'],
  ['delhi', 'दिल्ली'],
  ['goa', 'गोवा'],
  ['hyderabad', 'हैदराबाद'],
  ['igatpuri', 'इगतपुरी'],
  ['jaipur', 'जयपुर'],
  ['jodhpur', 'जोधपुर'],
  ['kasara', 'कसारा'],
  ['kolhapur', 'कोल्हापूर'],
  ['kolkata', 'कोलकाता'],
  ['lonavala', 'लोणावळा'],
  ['mahabaleshwar', 'महाबळेश्वर'],
  ['manali', 'मनाली'],
  ['mumbai', 'मुंबई'],
  ['mysuru', 'मैसूरु'],
  ['nagpur', 'नागपूर'],
  ['nashik', 'नाशिक'],
  ['new delhi', 'नई दिल्ली'],
  ['pune', 'पुणे'],
  ['shahapur', 'शहापूर'],
  ['shirdi', 'शिर्डी'],
  ['thane', 'ठाणे'],
  ['udaipur', 'उदयपुर'],
]);

export const devanagari = (name: string): string | undefined => DEVANAGARI.get(name.toLowerCase());

/** "Nashik, Maharashtra, India" is painted as "Nashik", with the rest set small. */
export const placeParts = (place: string) => {
  const [name, ...rest] = place.split(',').map((part) => part.trim());
  return { name, rest: rest.join(', ') };
};
