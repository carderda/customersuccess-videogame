/** What a person is called in short labels: their first name, or the whole name when it starts with a title ("Mr Hale"). */
export const shortName = (name: string) => (/^(Mr|Mrs|Ms|Dr|Mx)\.?\s/.test(name) ? name : name.split(" ")[0]!);
