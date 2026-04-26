#!/bin/bash

while true; do
    clear
    echo "--~~~--| LOG IN TO CONTINUE |--~~~--"
    echo ""
    echo "(Press Ctrl + C anytime to exit)"
    echo ""

    read -r -p "ENTER USERNAME - " user 

    line=$(grep "^$user:" users.txt)

    if [ -z "$line" ]; then
        echo ""
        echo "User doesn't exist"
        echo ""
        echo "1. Change username"
        echo "2. Exit"
        read -r -p "Choose option: " num

            if [ "$num" = "1" ]; then
                continue
            elif [ "$num" = "2" ]; then
                echo "Exiting..."
                exit 0
            else
                echo "Invalid option"
                sleep 3
            fi
    fi

    stored_pass=$(printf "%s" "$line" | cut -d ':' -f2- | tr -d '\r')

    while true; do
        clear
        echo "--~~~--| LOG IN TO CONTINUE |--~~~--"
        echo "(Press Ctrl + C anytime to exit)"
        echo ""
        echo "USERNAME: $user"
        echo ""

        read -r -s -p "ENTER PASSWORD - " pass
        echo ""

        if [ "$pass" = "$stored_pass" ]; then
            echo "Welcome master $user"
            sleep 1
            break 2
        else
            echo -n "Nice try"
            sleep 0.3
            echo -n "."
            sleep 0.3
            echo -n "."
            sleep 0.3
            echo -n "."
            sleep 0.3
            echo ""
            echo "But the password is incorrect"
            echo ""

            echo "1. Retry password"
            echo "2. Change username"
            echo "3. Exit"

            read -r -p "Choose option: " num

            if [ "$num" = "1" ]; then
                continue
            elif [ "$num" = "2" ]; then
                break
            elif [ "$num" = "3" ]; then
                echo "Exiting..."
                exit 0
            else
                echo "Invalid option"
                sleep 3
            fi
        fi
    done
done
while true; do
    clear
    echo ""
    echo "====== ADMIN DASHBOARD ======"
    echo ""
    echo "1. View recent games"
    echo "2. Filter by user"
    echo "3. Analytics"
    echo "4. Sort data"
    echo "5. Log rotation"
    echo "6. Delete entries"
    echo "7. Exit"
    echo ""
    echo "============================="
    read -r -p "Choose option: " choice
    if [[ "$choice" == "1" ]]; then
      clear
      if [[ ! -f "history.txt" ]]; then
          echo "history.txt not found."
      elif [[ ! -s "history.txt" ]]; then
          echo "No data available."
      else
          tail -n 10 history.txt
      fi
      echo ""
      read -p "Press Enter to continue..."
    elif [[ "$choice" == "2" ]]; then
        read -r -p "Enter username: " user
        if [[ -z "$user" ]]; then
            echo "Username cannot be empty"
        elif [[ ! -f "history.txt" ]]; then
            echo "history.txt not found."
        elif [[ ! -s "history.txt" ]]; then
            echo "No data available."
        else
            grep "] $user |" history.txt || echo "No records found"
        fi
    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "3" ]]; then
        if [[ ! -f "history.txt" ]]; then
            echo "history.txt not found."
        elif [[ ! -s "history.txt" ]]; then
            echo "No data available."
        else
        awk -F'|' '{
            score += $2
            duration += $4
            total++

            if ($2 > max_score) max_score = $2
            if (min_score == "" || $2 < min_score) min_score = $2

            if ($3 ~ /WALL/) wall++
            if ($3 ~ /SELF/) self++
        }
        END {
            if (total > 0) {
                printf "Total Games: %d\n", total
                printf "Mean Score: %.2f\n", score/total
                printf "Mean Duration: %.2f\n", duration/total

                printf "Max Score: %d\n", max_score
                printf "Min Score: %d\n", min_score

                printf "Wall Deaths: %d\n", wall
                printf "Self Deaths: %d\n", self

                printf "Wall Death Fraction: %.2f\n", wall/total

                if (wall > self)
                    print "Most Common Death: WALL"
                else if (self > wall)
                    print "Most Common Death: SELF"
                else
                    print "Most Common Death: Equal"
            } else {
                print "No valid data"
            }
        }' history.txt
        fi
        echo ""
        read -p "Press Enter to continue..."
    elif [[ "$choice" == "4" ]]; then
        echo "Option 4 selected"

    echo "Sort by:"
    echo "1. Username"
    echo "2. Score"
    echo "3. Timestamp (default)"
    read -r -p "Choose option: " sort_choice

    if [[ ! -f "history.txt" ]]; then
        echo "history.txt not found."

    elif [[ ! -s "history.txt" ]]; then
        echo "No data available."

    else
        if [[ "$sort_choice" == "1" ]]; then
            sort -t '|' -k1 history.txt
        elif [[ "$sort_choice" == "2" ]]; then
            sort -t '|' -k2 -n history.txt
        else
            sort history.txt
        fi
    fi

    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "5" ]]; then
        echo "Option 5 selected"

    if [[ ! -f "history.txt" ]]; then
        echo "history.txt not found."

    elif [[ ! -s "history.txt" ]]; then
        echo "No data available."

    else
        backup="history_$(date +%Y%m%d_%H%M%S).txt"
        cp history.txt "$backup"
        tail -n 10 history.txt > temp.txt
        mv temp.txt history.txt

        echo "Log rotated successfully."
        echo "Backup saved as: $backup"
    fi
    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "6" ]]; then
        echo "Option 6 selected"
    echo "Delete options:"
    echo "1. Delete by username"
    echo "2. Delete invalid format entries"
    read -r -p "Choose option: " del_choice

    if [[ ! -f "history.txt" ]]; then
        echo "history.txt not found."

    elif [[ ! -s "history.txt" ]]; then
        echo "No data available."

    else
        if [[ "$del_choice" == "1" ]]; then
            read -r -p "Enter username: " user

            if [[ -z "$user" ]]; then
                echo "Username cannot be empty"
            else
                echo ""
                echo "Matching entries:"
                grep "] $user |" history.txt || echo "No records found"

                echo ""
                read -r -p "Confirm delete? (y/n): " confirm

                if [[ "$confirm" == "y" ]]; then
                    sed -i "/] $user |/d" history.txt
                    echo "Entries deleted."
                else
                    echo "Deletion cancelled."
                fi
            fi

        elif [[ "$del_choice" == "2" ]]; then
            echo "This will remove improperly formatted lines."
            read -r -p "Confirm delete invalid entries? (y/n): " confirm

            if [[ "$confirm" == "y" ]]; then
                sed -i '/^\[[0-9]\{4\}-/!d' history.txt
                echo "Invalid entries removed."
            else
                echo "Cancelled."
            fi

        else
            echo "Invalid option"
        fi
    fi

    echo ""
    read -p "Press Enter to continue..."
    elif [[ "$choice" == "7" ]]; then
        echo "Exiting..."
        exit 0
    else
        echo "Invalid option"
        sleep 1
        echo "Reloading Admin Dashboard"
        sleep 3
    fi

done