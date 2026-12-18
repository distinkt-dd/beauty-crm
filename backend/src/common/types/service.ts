export type TServicePhoto = {
  id: string;
  url: string;
  createdAt: Date;
  updatedAt: Date;
};

export type TService = {
  id: string;
  salonId: string;
  name: string;
  description: string | null;
  price: number;
  photos: TServicePhoto[];
  createdAt: Date;
  updatedAt: Date;
};
