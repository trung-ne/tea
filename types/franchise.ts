export type FranchiseModel = {
  key: string;
  title: string;
  area: string;
  description: string;
  highlights: string[];
  featured?: boolean;
};

export type FranchiseStep = {
  order: number;
  title: string;
};

export type FranchiseAdvantage = {
  title: string;
  description: string;
};
