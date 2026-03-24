export type WatchStatus = "want" | "watching" | "watched";

export interface TMDBMovieSummary {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
}

export interface TMDBMovieDetails extends TMDBMovieSummary {
  imdb_id: string | null;
  runtime: number | null;
  genres: Array<{ id: number; name: string }>;
  status: "Rumored" | "Planned" | "In Production" | "Post Production" | "Released" | "Canceled";
  tagline: string | null;
}

export interface TMDBCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface TMDBCrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
}

export interface TMDBMovieCredits {
  cast: TMDBCastMember[];
  crew: TMDBCrewMember[];
}

export interface TMDBMovieReview {
  id: string;
  author: string;
  content: string;
  created_at: string;
  url: string;
}

export interface TMDBPersonDetails {
  id: number;
  name: string;
  profile_path: string | null;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string;
  popularity: number;
}

export interface TMDBPersonMovieCreditItem {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  character?: string;
  job?: string;
  department?: string;
}

export interface TMDBPersonMovieCredits {
  cast: TMDBPersonMovieCreditItem[];
  crew: TMDBPersonMovieCreditItem[];
}

export interface NetworkNode {
  id: string;
  type: "person" | "movie";
  label: string;
  imageUrl: string | null;
  popularity: number;
  isTrending: boolean;
}

export interface NetworkEdge {
  source: string;
  target: string;
  type: "directed" | "acted" | "collaborated";
  weight: number;
}

export interface MovieDna {
  tension: number;
  emotion: number;
  action: number;
  darkTone: number;
  comedy: number;
  mindBending: number;
}

export interface OMDbRatingEntry {
  Source: string;
  Value: string;
}

export interface OMDbMovieResponse {
  imdbRating: string;
  imdbVotes: string;
  Metascore: string;
  Awards?: string;
  Ratings?: OMDbRatingEntry[];
  Response: "True" | "False";
  Error?: string;
}

export interface UnifiedRatings {
  tmdb: string | null;
  tmdbVotes: number | null;
  imdb: string | null;
  rottenTomatoes: string | null;
  metacritic: string | null;
  imdbVotes: string | null;
}

export interface MajorAwards {
  academy: string | null;
  cannes: string | null;
  venice: string | null;
  berlinale: string | null;
  goldenGlobe: string | null;
  bafta: string | null;
  criticsChoice: string | null;
  rawAwards: string | null;
}

export interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

export interface WatchProviders {
  flatrate: Provider[];
  rent: Provider[];
  buy: Provider[];
  link: string | null;
  region: string;
  regionLabel: string;
  isFallback: boolean;
}

export interface TheaterShowtime {
  startsAt: string;
  endsAt: string;
  hall: string;
}

export interface TheaterVenueSchedule {
  venue: "CGV" | "LOTTE" | "MEGABOX";
  branchName: string;
  showtimes: TheaterShowtime[];
}

export interface TheaterDailySchedule {
  date: string;
  weekday: string;
  isToday: boolean;
  venues: TheaterVenueSchedule[];
}

export interface TheaterSchedule {
  cgv: boolean;
  lotteCinema: boolean;
  megaBox: boolean;
  checkedAt: string;
  days: TheaterDailySchedule[];
  nowPlayingInKr: boolean | null;
  /** Vercel 등에서 Playwright 크롤러를 끈 경우 true */
  theaterCrawlerDisabled?: boolean;
}

export interface WatchlistMovie {
  id: number;
  title: string;
  posterPath: string | null;
  releaseDate: string;
  status: WatchStatus;
  updatedAt: number;
}

export interface FilmingLocation {
  id: number;
  movieId: number;
  movieTitle: string;
  placeName: string;
  address: string;
  lat: number;
  lng: number;
  description: string | null;
  sceneHint: string | null;
  spoilerLevel: number;
  isApproved: boolean;
  createdAt: string;
}
