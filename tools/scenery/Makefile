CXX = clang++
CXXFLAGS = -std=c++20 -O3 -march=native -ffast-math -Wall -Wextra -Isrc -isystem lib -isystem lib/oidn/include
LDFLAGS = -Llib/oidn/lib -lOpenImageDenoise -Wl,-rpath,$(CURDIR)/lib/oidn/lib
OBJ = $(patsubst src/%.cpp,build/%.o,$(wildcard src/*.cpp))

# make: just the renderer. make all: fetch the scans, render everything, write the WebP files.
build/scenery: $(OBJ)
	$(CXX) -o $@ $^ $(LDFLAGS)

build/%.o: src/%.cpp $(wildcard src/*.h) | build
	$(CXX) $(CXXFLAGS) -c -o $@ $<

build:
	mkdir -p build out

all:
	python3 fetch.py
	$(MAKE) build/scenery
	./all.sh
	./encode.sh

.PHONY: all
