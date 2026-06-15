export type PrimitiveType = string | number | boolean | null;

export type PickUnion<T1 extends string | number, T2 extends T1> = keyof Pick<
  Record<T1, string>,
  T2
>;

export type JSONObject = {
  [k: string]:
    | PrimitiveType
    | JSONObject
    | (PrimitiveType | JSONObject)[]
    | undefined;
};
