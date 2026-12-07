export const Paths = { cache: { uri: "file:///cache" } };
export const write = jest.fn<Promise<void>, [string, { encoding: string }]>();
export const remove = jest.fn();
export const File = jest.fn((directory: typeof Paths.cache, name: string) => ({
  uri: `${directory.uri}/${name}`,
  write,
  delete: remove,
  exists: true,
}));
