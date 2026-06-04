declare const brand: unique symbol;

export type Brand<K, T> = K & {
  readonly [brand]: T;
};

export type Timestamp = Brand<string, "Timestamp">;

export type VigilithId = Brand<string, "VigilithId">;
