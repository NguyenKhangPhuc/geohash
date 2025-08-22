/// The overall idea is to convert longtitude and latitude to geohash.
/// I will assume that you guys know what geohash algorithm is and what is its usecases.
/// Imagine that longtitude and latitude is x,y
/// We will try to convert x,y to z. Z here is a GeoHash.
/// The workflow is: 
/// 1. Convert x,y to binary (we do not convert it in a normal way, we convert it with our own algorithm, to make a 32 bits binary)
/// 2. Why we need to convert x,y to 32 bits? Because later on we will interleave them x[0] y[0],... x[31] y[31].
///    and when we interleave them, we will have a binary chain with 64 bits. 
///    If we convert it normally, we will result in a binary chain with 128 bits (and we dont need that much bits).
/// 3. Why we dont need that much bits? Because a geohash alphabets is base32, base32 means that each character in 
//     geohash alphabet == xxxxx (5 binary bits), a geohash has at most 12 characters so we need at most 5 * 12 = 60 binary bits.
/// 4. We have 64 bits after interleaving, we just need to take 60 first binary bits.
/// 5. Split 60 bits into groups of 5 binary bits then we will have 12 groups, each group represent a geohash character.
/// 6. The algorithm for transforming x, y into a geoHash is :
///     a. Convert x,y to 32 binary bits:
///         - Imagining that you have a longtitude and a latitude, a longtitude is between [-180, 180), a latitude is between [-90, 90)
///         - For the longtitude, you first find the middle of the start and end of it, which is == 0 at first, then you split it into [-180, 0) and [0, 180),
///         - Next you compare the longtitude of the customer with two ranges above, if it in left range so we have a binary 0, in right range we have a binary 1.
///         - Continue to split it and compare 32 times, then we have 32 binary bits. We do the same for the latitude.
///     b. Interleave x,y to 64 binary bits:
///         - After that we will interleave the two chain into one chain. We will have the binary chain of 64 bits.
///         - Only take first 60 binary bits because we only need at most 60 binary bits.
///         - Split them into 12 groups of 5 binary bits.
///     c. Transform 12 groups of 5 binary bits to a geohash:
///         - Calculate the value of 5 binary bits: for example '11111' is 31, we take the alphabets[31] === 'z', add it to the result geohash
///         - Continue to do so until we get 12 geohash characters, that is the result.


const base32GeoHashAlphabet = [
    ///Geohash unique alphabets, order of the character is important!
    '0', '1', '2', '3', '4', '5', '6', '7',
    '8', '9', 'b', 'c', 'd', 'e', 'f', 'g',
    'h', 'j', 'k', 'm', 'n', 'p', 'q', 'r',
    's', 't', 'u', 'v', 'w', 'x', 'y', 'z'
]

const coordinateTo32BitsLevel = (longtitude, latitude) => {
    ///Function to convert the longtitude and latitude to 32 binary bits.
    let startLongtitude = -180; ///The first start longtitude is -180
    let midLongtitude = 0;  ///The first start middle Longtitude is 0 (middle of startLongtitude and endLongtitude)
    let endLongtitude = 180;    ///The first end longtitude is 180 
    let longtitudeToBits = '';  ///String to contain 32 binary bits of longtitude
    let startLatitude = -90; ///The first start longtitude is -180
    let midLatitude = 0; ///The first start middle Longtitude is 0 (middle of startLongtitude and endLongtitude)
    let endLatitude = 90;  ///The first end longtitude is 180 
    let latitudeToBits = ''; ///String to contain 32 binary bits of latitude.

    /// Because we need 32 bits so I make a for loop run 32 times.
    for (let i = 0; i < 32; i++) {
        if (latitude >= startLatitude && latitude < midLatitude) {
            ///Check if the latitude is on the leftside.
            ///If it is, then add binary bit '0' to the return string.
            ///Set the end latitude to the current mid latitude.
            ///Calculate the new mid latitude.
            latitudeToBits += '0';
            endLatitude = midLatitude;
            midLatitude = (startLatitude + endLatitude) / 2;
        } else if (latitude >= midLatitude && latitude < endLatitude) {
            ///Check if the latitude is on the rightside.
            ///If it is, then add binary bit '1' to the return string.
            ///Set the start latitude to the current mid latitude.
            ///Calculate the new mid latitude.
            latitudeToBits += '1';
            startLatitude = midLatitude;
            midLatitude = (startLatitude + endLatitude) / 2;
        }
        if (longtitude >= startLongtitude && longtitude < midLongtitude) {
            ///Check if the longtitude is on the leftside.
            ///If it is, then add binary bit '0' to the return string.
            ///Set the end longtitude to the current mid longtitude.
            ///Calculate the new mid longtitude.
            longtitudeToBits += '0';
            endLongtitude = midLongtitude;
            midLongtitude = (startLongtitude + endLongtitude) / 2;
        } else if (longtitude >= midLongtitude && longtitude < endLongtitude) {
            ///Check if the longtitude is on the rightside.
            ///If it is, then add binary bit '1' to the return string.
            ///Set the start longtitude to the current mid longtitude.
            ///Calculate the new mid longtitude.
            longtitudeToBits += '1';
            startLongtitude = midLongtitude;
            midLongtitude = (startLongtitude + endLongtitude) / 2;
        }
    }
    return { longtitudeToBits, latitudeToBits }
}

const interleavingBits = (longtitudeToBits, latitudeToBits) => {
    ///Interleave the 32 binary bits longitude and 32 binary bits latitude to 64 binary bits chain.
    ///x[0] y[0] ,... x[31] y[31].
    let interleavedBits = ''
    for (let i = 0; i < longtitudeToBits.length; i++) {
        interleavedBits += longtitudeToBits[i];
        interleavedBits += latitudeToBits[i];
    }
    return interleavedBits
}

const bits64LevelToArrayOf5Bits = (interleavedBits) => {
    ///Take the first 60 binary bits out of total 64 binary bits.
    ///Then make an array of length 12, each element in the array == 5 binary bits.
    let bits64To60 = interleavedBits.substring(0, interleavedBits.length - 4)
    let bits5Each = '';
    let arrayOf5BitsEach = [];
    for (let i = 0; i < bits64To60.length; i++) {
        ///Addding the current binary bit to the 5 binary bits element.
        bits5Each += bits64To60[i];
        ///If it has enough 5 binary bits element.
        if ((i + 1) % 5 == 0) {
            ///Add the current string to the array.
            arrayOf5BitsEach.push(bits5Each);
            ///Reset the current string to add new element.
            bits5Each = '';
        }
    }
    return arrayOf5BitsEach;
}

const bitsToGeoHashAlphabets = (arrayOf5BitsEach) => {
    ///Transform the array of 5 binary bits element into a geohash
    let hashValue = '';
    ///Loop through the array.
    for (let i = 0; i < arrayOf5BitsEach.length; i++) {
        ///Take the 5 binary bits chain from the array, and calculate it to return a single geohash character
        let geoAlphabetValue = calculateBinaryToGeoHashAlphabet(arrayOf5BitsEach[i])
        ///Add the single geohash character to the final geohash
        hashValue += geoAlphabetValue
    }
    return hashValue
}

const calculateBinaryToGeoHashAlphabet = (bits5Each) => {
    ///Calculate the 5 binary bits chain into decimal. (for example: '11111' == 31 in decimal)
    let value = 0;///The decimal value of the 5 binary bits chain
    let bitsExponent = bits5Each.length;///Because we go from the left to the right of the string, but the exponent of the binary bit is the opposite way. So this contain the current exponent of the binary bit, starting from 5.
    for (let i = 0; i < bits5Each.length; i++) {
        ///Decrease the bits exponent by 1, so at first it will be 4.
        bitsExponent -= 1;
        console.log(bitsExponent)
        if (bits5Each[i] == '0') {
            ///If the current binary bit is '0', we dont need to calculate because it is always 0;
            continue;
        }
        ///If the current binary bit is '1', we calculate the binary bit to decimal, and add it to the final value.
        ///For example, if we have '10001', we take the index 0, which is binary '1', calculate it by 1 * (2 ^ 4) = 16, add it to the final value.
        value += Math.pow(2, bitsExponent);
        if (bitsExponent < 0) break;
    }
    ///Return the geohash character base on the final decimal value of the 5 binary bits chain
    return base32GeoHashAlphabet[value];
}

const main = () => {
    ///Transform longtitude and latitude into 32 binary bits.
    let { longtitudeToBits, latitudeToBits } = coordinateTo32BitsLevel(-34, 12);
    console.log(longtitudeToBits, latitudeToBits)
    ///Interleave two 32 binary bits chain into 1 64 binary bits chain.
    let interleavedBits = interleavingBits(longtitudeToBits, latitudeToBits);
    console.log(interleavedBits)
    ///Transform the 64 binary bits chain into an array with 12 length of 5 binary bits chain ['10101', '00000',....].
    let arrayOf5BitsEach = bits64LevelToArrayOf5Bits(interleavedBits);
    console.log(arrayOf5BitsEach)
    ///Transform the array above to the final hashvalue.
    let hashValue = bitsToGeoHashAlphabets(arrayOf5BitsEach);
    console.log(hashValue)
}
main()