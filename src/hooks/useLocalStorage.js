import { useState, useEffect } from 'react'


const useLocalStorage = (key) => {

    const [value, setValue] = useState()

    useEffect(() => {
        try {
            setValue(JSON.parse(localStorage.getItem(key)));
        } catch (err) {
            setValue(localStorage.getItem(key));
        }
    }, [key]);

    const setItem = (value) => {
        setValue(value)
        // check value is null or the type of json
        localStorage.setItem(key, JSON.stringify(value));
    }

    const removeItem = () => {
        setValue()
        localStorage.removeItem(key);
    }

    return { value, setItem, removeItem }
}


// const useLocalStorage = (key) => {
//     const [, setState] = useState()
//     const localStorageValue = localStorage.getItem(key)

//     useEffect(() => {
//         if (localStorageValue) {
//             setState(JSON.parse(localStorageValue))
//         }
//     }, [localStorageValue])

//     const set = (to) => {
//         setState(to)
//         localStorage.setItem(key, JSON.stringify(to))
//     }

//     const remove = () => {
//         setState(null)
//         localStorage.removeItem(key)
//     }

//     return { state, update, remove }
// }

export default useLocalStorage;