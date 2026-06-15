export declare global {
  export type ModelReturnType<T> = AwaitReturnType<ReturnType<T>>;
}
