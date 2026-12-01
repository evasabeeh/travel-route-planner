FROM debian:bookworm-slim AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential cmake \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /src
COPY CMakeLists.txt ./
COPY ai/ ./ai/
COPY api/ ./api/
COPY cli/ ./cli/
COPY data/ ./data/
COPY domain/ ./domain/
COPY routing/ ./routing/
COPY locations.csv routes.csv ./

RUN cmake -S . -B build \
    -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_TESTING=OFF \
    && cmake --build build --target travel_api --parallel

FROM debian:bookworm-slim

RUN groupadd --system app \
    && useradd --system --gid app --no-create-home app

WORKDIR /app
COPY --from=build /src/build/travel_api ./travel_api
COPY --from=build /src/locations.csv /src/routes.csv ./

ENV PORT=8080
EXPOSE 8080
USER app
CMD ["./travel_api"]
